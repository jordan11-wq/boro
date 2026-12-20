package ci.boro.livreur;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.NotificationCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Plugin natif Bôrô Livreur (Phase 0.7) :
 * - Crée le canal Android haute priorité `boro_urgent_offers` (sonnerie + vibration forte)
 * - Déclenche une notification Full-Screen Intent qui réveille un téléphone verrouillé
 * - Ouvre les écrans système Android pour désactiver l'optimisation batterie (Tecno/Infinix/Xiaomi)
 */
@CapacitorPlugin(name = "FullScreenOffer")
public class FullScreenOfferPlugin extends Plugin {

    public static final String CHANNEL_ID = "boro_urgent_offers";
    private static final String CHANNEL_NAME = "Nouvelles courses Bôrô (urgent)";
    private static final int OFFER_NOTIFICATION_ID = 22501;

    @Override
    public void load() {
        super.load();
        createUrgentChannel(getContext());
    }

    public static void createUrgentChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) {
            return;
        }

        Uri ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        AudioAttributes audioAttributes = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();

        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            CHANNEL_NAME,
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Sonnerie prioritaire plein écran lorsqu'une nouvelle livraison arrive.");
        channel.setSound(ringtoneUri, audioAttributes);
        channel.enableVibration(true);
        channel.setVibrationPattern(new long[] { 0, 500, 250, 500, 250, 800 });
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        channel.setBypassDnd(true);

        manager.createNotificationChannel(channel);
    }

    @PluginMethod
    public void ensureUrgentChannel(PluginCall call) {
        Context context = getContext();
        createUrgentChannel(context);

        JSObject result = new JSObject();
        result.put("channelId", CHANNEL_ID);
        result.put("sdkInt", Build.VERSION.SDK_INT);
        result.put("ignoringBatteryOptimizations", isIgnoringBatteryOptimizations(context));
        result.put("canUseFullScreenIntent", canUseFullScreenIntent(context));
        call.resolve(result);
    }

    @PluginMethod
    public void showIncomingOffer(PluginCall call) {
        final String offerId = call.getString("offerId", "OFF-SPIKE-01");
        final String title = call.getString("title", "Nouvelle course Bôrô (+1 681 FCFA net)");
        final String body = call.getString("body", "Marcory Zone 4 → Cocody Angré · 10 km · 20 s pour accepter");
        final int delaySeconds = Math.max(0, call.getInt("delaySeconds", 0));

        final Context context = getContext().getApplicationContext();
        createUrgentChannel(context);

        Runnable trigger = () -> dispatchFullScreenNotification(context, offerId, title, body);

        if (delaySeconds > 0) {
            new Handler(Looper.getMainLooper()).postDelayed(trigger, delaySeconds * 1000L);
        } else {
            trigger.run();
        }

        JSObject result = new JSObject();
        result.put("scheduled", true);
        result.put("offerId", offerId);
        result.put("delaySeconds", delaySeconds);
        call.resolve(result);
    }

    @PluginMethod
    public void cancelIncomingOffer(PluginCall call) {
        NotificationManager manager = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.cancel(OFFER_NOTIFICATION_ID);
        }
        call.resolve();
    }

    @PluginMethod
    public void openBatteryOptimizationSettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !isIgnoringBatteryOptimizations(context)) {
                intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
            } else {
                intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            call.resolve();
        } catch (Exception ex) {
            call.reject("Impossible d'ouvrir les réglages de batterie Android.", ex);
        }
    }

    @PluginMethod
    public void openFullScreenIntentSettings(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent;
            if (Build.VERSION.SDK_INT >= 34) {
                intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
            } else {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                intent.putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName());
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            call.resolve();
        } catch (Exception ex) {
            call.reject("Impossible d'ouvrir les réglages de notification plein écran.", ex);
        }
    }

    @SuppressWarnings("deprecation")
    private void dispatchFullScreenNotification(Context context, String offerId, String title, String body) {
        PowerManager powerManager = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (powerManager != null) {
            PowerManager.WakeLock wakeLock = powerManager.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP,
                "ci.boro.livreur:IncomingOfferWakeLock"
            );
            wakeLock.acquire(10_000L);
        }

        Intent fullScreenIntent = new Intent(context, MainActivity.class);
        fullScreenIntent.setFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_SINGLE_TOP
                | Intent.FLAG_ACTIVITY_CLEAR_TOP
        );
        fullScreenIntent.putExtra("boroOfferId", offerId);

        int pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            pendingFlags |= PendingIntent.FLAG_IMMUTABLE;
        }

        PendingIntent fullScreenPendingIntent = PendingIntent.getActivity(
            context,
            OFFER_NOTIFICATION_ID,
            fullScreenIntent,
            pendingFlags
        );

        Uri ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setSound(ringtoneUri)
            .setVibrate(new long[] { 0, 500, 250, 500, 250, 800 })
            .setAutoCancel(true)
            .setTimeoutAfter(22_000L)
            .setContentIntent(fullScreenPendingIntent)
            .setFullScreenIntent(fullScreenPendingIntent, true);

        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            manager.notify(OFFER_NOTIFICATION_ID, builder.build());
        }
    }

    private boolean isIgnoringBatteryOptimizations(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return true;
        }
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        return pm != null && pm.isIgnoringBatteryOptimizations(context.getPackageName());
    }

    private boolean canUseFullScreenIntent(Context context) {
        if (Build.VERSION.SDK_INT < 34) {
            return true;
        }
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        return manager != null && manager.canUseFullScreenIntent();
    }
}
