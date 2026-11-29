package com.ngobrolyuk.app;

import android.app.ActivityManager;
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
import java.util.List;
import java.util.Map;

public class NgobrolYukFcmService extends FirebaseMessagingService {
    private static Ringtone ringtoneAktif = null;
    private static Vibrator vibratorAktif = null;
    private static boolean sedangBerdering = false;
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
        String targetTipe = (data != null && data.get("targetTipe") != null) ? data.get("targetTipe") : "pribadi";
        String targetId = (data != null && data.get("targetId") != null) ? data.get("targetId") : "umum";
        String judul = (data != null && data.get("judul") != null)
            ? data.get("judul")
            : (remoteMessage.getNotification() != null && remoteMessage.getNotification().getTitle() != null
                ? remoteMessage.getNotification().getTitle()
                : "NgobrolYukk");
        String isi = (data != null && data.get("isi") != null)
            ? data.get("isi")
            : (remoteMessage.getNotification() != null && remoteMessage.getNotification().getBody() != null
                ? remoteMessage.getNotification().getBody()
                : "Pesan baru");

        if ("panggilan".equals(targetTipe)) {
            bangunkanLayar(35000);
            if (!apakahAplikasiDiLayarDepan(getApplicationContext())) {
                mulaiDeringDanGetarTerusMenerus(getApplicationContext());
                tampilkanNotifikasiPanggilanLayarPenuh(judul, isi);
            }
        } else {
            bangunkanLayar(6000);
            if (!apakahAplikasiDiLayarDepan(getApplicationContext())) {
                tampilkanNotifikasiChat(targetTipe, targetId, judul, isi);
            }
        }
    }

    public static boolean apakahAplikasiDiLayarDepan(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                return false;
            }
            ActivityManager am = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
            if (am == null) return false;
            List<ActivityManager.RunningAppProcessInfo> procs = am.getRunningAppProcesses();
            if (procs == null) return false;
            String pkg = context.getPackageName();
            for (ActivityManager.RunningAppProcessInfo proc : procs) {
                if (proc.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND && pkg.equals(proc.processName)) {
                    return true;
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return false;
    }

    private void bangunkanLayar(long durasiMs) {
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP | PowerManager.ON_AFTER_RELEASE,
                    "NgobrolYukk:ScreenWakeLock"
                );
                wl.acquire(durasiMs);
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static synchronized void mulaiDeringDanGetarTerusMenerus(Context ctx) {
        if (ctx == null || sedangBerdering) return;
        sedangBerdering = true;
        timerStopOtomatis.removeCallbacksAndMessages(null);
        try {
            Uri uriDering = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            ringtoneAktif = RingtoneManager.getRingtone(ctx.getApplicationContext(), uriDering);
            if (ringtoneAktif != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    ringtoneAktif.setLooping(true);
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    ringtoneAktif.setAudioAttributes(
                        new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    );
                }
                ringtoneAktif.play();
            }

            vibratorAktif = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibratorAktif != null && vibratorAktif.hasVibrator()) {
                long[] polaGetar = {0, 800, 400, 800, 400};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibratorAktif.vibrate(VibrationEffect.createWaveform(polaGetar, 0));
                } else {
                    vibratorAktif.vibrate(polaGetar, 0);
                }
            }

            final Context appCtx = ctx.getApplicationContext();
            timerStopOtomatis.postDelayed(() -> hentikanDeringDanGetarTerusMenerus(appCtx), 45000);
        } catch (Exception e) {
            sedangBerdering = false;
            e.printStackTrace();
        }
    }

    public static synchronized void hentikanDeringDanGetarTerusMenerus(Context ctx) {
        sedangBerdering = false;
        timerStopOtomatis.removeCallbacksAndMessages(null);
        try {
            if (ringtoneAktif != null) {
                if (ringtoneAktif.isPlaying()) {
                    ringtoneAktif.stop();
                }
                ringtoneAktif = null;
            }
            if (vibratorAktif != null) {
                vibratorAktif.cancel();
                vibratorAktif = null;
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

    private void tampilkanNotifikasiChat(String targetTipe, String targetId, String judul, String isi) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        boolean isGrup = "grup".equals(targetTipe);
        String channelId = isGrup ? "notifikasi_grup_wa_v3" : "notifikasi_pesan_wa_v3";
        String channelName = isGrup ? "Notifikasi grup" : "Notifikasi pesan";

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                channelId,
                channelName,
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 250, 100, 250});
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }

        Intent intentBuka = new Intent(this, MainActivity.class);
        intentBuka.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent piBuka = PendingIntent.getActivity(
            this, targetId.hashCode(), intentBuka, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(judul)
            .setContentText(isi)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(isi))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(Notification.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(piBuka);

        nm.notify(("chat_" + targetId).hashCode(), builder.build());
    }

    private void tampilkanNotifikasiPanggilanLayarPenuh(String judul, String isi) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        String channelId = "notifikasi_panggilan_wa_v3";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                channelId,
                "Notifikasi panggilan",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }

        Intent intentBuka = new Intent(this, MainActivity.class);
        intentBuka.putExtra("bukaPanggilanLangsung", true);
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
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(true)
            .setContentIntent(piBuka)
            .setFullScreenIntent(piBuka, true)
            .addAction(android.R.drawable.ic_menu_call, "Angkat / Buka", piBuka)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Matikan Dering", piStop);

        Notification notif = builder.build();
        notif.flags |= Notification.FLAG_INSISTENT | Notification.FLAG_ONGOING_EVENT;
        nm.notify(ID_NOTIF_PANGGILAN, notif);

        // Langsung buka layar panggilan di atas lockscreen tanpa meminta kunci layar
        try {
            startActivity(intentBuka);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public static class StopDeringReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            hentikanDeringDanGetarTerusMenerus(context);
        }
    }
}