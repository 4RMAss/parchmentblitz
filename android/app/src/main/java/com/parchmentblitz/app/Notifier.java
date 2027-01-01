package com.parchmentblitz.app;

import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Los avisos del teléfono, con el juego cerrado. Hay dos clases:
 * - Novedades (retos, ataques, premios): se preguntan al servidor cada cierto tiempo (Watch) o al instante,
 *   cuando Firebase despierta a la app (Push). Ese mensaje no lleva datos.
 * - Recordatorios (obras listas, racha): el juego calcula su hora al cerrarse y aquí se programan (Clock).
 * Los textos, los canales y cada cuánto se pregunta los manda la página (avisos.js), así que se cambian sin
 * actualizar la app.
 */
final class Notifier {
    private static final int ID = 1, JOB = 1;
    private static final long TOO_LATE = 12 * 3600000L; // un recordatorio sin límite propio (until) sirve hasta entonces

    private Notifier() { }

    private static SharedPreferences store(Context context) {
        return context.getSharedPreferences("avisos", Context.MODE_PRIVATE);
    }

    private static NotificationManager manager(Context context) {
        return (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    static boolean isAllowed(Context context) {
        return manager(context).areNotificationsEnabled();
    }

    /** Clave secreta de este teléfono: con ella pregunta por lo suyo sin tener la sesión del jugador. */
    static synchronized String key(Context context) {
        String key = store(context).getString("key", null);
        if (key != null) return key;
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        StringBuilder text = new StringBuilder();
        for (byte one : bytes) text.append(String.format("%02x", one));
        store(context).edit().putString("key", text.toString()).apply();
        return text.toString();
    }

    private static JSONObject config(Context context) {
        try {
            return new JSONObject(store(context).getString("config", ""));
        } catch (JSONException e) {
            return null; // avisos apagados
        }
    }

    /* ---------- Lo que manda el juego ---------- */
    static void setUp(Context context, String json) throws JSONException {
        JSONObject config = new JSONObject(json);
        store(context).edit().putString("config", json).apply();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            JSONArray channels = config.getJSONArray("channels");
            for (int i = 0; i < channels.length(); i++) {
                JSONObject one = channels.getJSONObject(i);
                manager(context).createNotificationChannel(new NotificationChannel(one.getString("id"), one.getString("name"),
                    one.optBoolean("strong") ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT));
            }
        }
        watch(context, config.optInt("every", 30));
        if (connect(context)) FirebaseMessaging.getInstance().getToken().addOnSuccessListener(token -> new Thread(() -> register(context, token)).start());
    }

    /** Apaga todo: el jugador lo pidió o cerró sesión. */
    static void stop(Context context) {
        store(context).edit().remove("config").remove("plan").apply();
        ((JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE)).cancel(JOB);
        wind(context);
        manager(context).cancelAll();
    }

    /** Al abrir el juego, lo avisado ya sobra: está dentro. */
    static void clear(Context context) {
        manager(context).cancelAll();
    }

    private static void watch(Context context, int minutes) {
        JobScheduler jobs = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        long every = Math.max(15, minutes) * 60000L;
        JobInfo old = jobs.getPendingJob(JOB);
        if (old != null && old.getIntervalMillis() == every) return; // programarlo otra vez lo reiniciaría
        jobs.schedule(new JobInfo.Builder(JOB, new ComponentName(context, Watch.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(every).setPersisted(true).build());
    }

    /* ---------- Novedades del servidor ---------- */
    /** Avisa de lo nuevo. Devuelve si el jugador ya entró hoy (también desde otro aparato). */
    private static synchronized boolean check(Context context) {
        JSONObject config = config(context);
        if (config == null || GameActivity.isVisible || !isAllowed(context)) return false;
        try {
            String answer = call(config, "device_news", new JSONObject().put("p_key", key(context)));
            if ("null".equals(answer)) { // la cuenta se cerró o este teléfono ya no está apuntado
                stop(context);
                return false;
            }
            JSONObject result = new JSONObject(answer);
            JSONArray news = result.getJSONArray("news");
            JSONObject texts = config.getJSONObject("texts");
            for (int i = Math.max(0, news.length() - 5); i < news.length(); i++) {
                JSONObject one = news.getJSONObject(i), text = texts.optJSONObject(one.getString("kind"));
                if (text == null) continue;
                JSONObject filled = new JSONObject(text.toString());
                for (String part : new String[] { "title", "text" }) filled.put(part, fill(text.optString(part), one));
                show(context, filled, one.getString("kind") + "|" + one.optString("name"));
            }
            return result.optBoolean("today");
        } catch (IOException | JSONException e) {
            return false; // sin conexión: en la próxima
        }
    }

    private static String fill(String text, JSONObject values) {
        for (Iterator<String> names = values.keys(); names.hasNext();) {
            String name = names.next();
            text = text.replace("{" + name + "}", values.optString(name));
        }
        return text;
    }

    private static String call(JSONObject config, String name, JSONObject body) throws IOException, JSONException {
        HttpURLConnection connection = (HttpURLConnection) new URL(config.getString("url") + "/rest/v1/rpc/" + name).openConnection();
        try {
            connection.setConnectTimeout(4000);
            connection.setReadTimeout(5000);
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("apikey", config.getString("apikey"));
            try (OutputStream out = connection.getOutputStream()) {
                out.write(body.toString().getBytes(StandardCharsets.UTF_8));
            }
            if (connection.getResponseCode() >= 300) throw new IOException("HTTP " + connection.getResponseCode());
            ByteArrayOutputStream answer = new ByteArrayOutputStream();
            try (InputStream in = connection.getInputStream()) {
                byte[] part = new byte[4096];
                for (int n; (n = in.read(part)) > 0;) answer.write(part, 0, n);
            }
            return answer.toString("UTF-8").trim();
        } finally {
            connection.disconnect();
        }
    }

    /* ---------- Firebase: avisar al instante ---------- */
    /** Prepara Firebase si el juego ya tiene su proyecto. Sin él, las novedades se preguntan cada cierto tiempo. */
    static boolean connect(Context context) {
        JSONObject config = config(context), push = config == null ? null : config.optJSONObject("push");
        if (push == null) return false;
        if (FirebaseApp.getApps(context).isEmpty()) {
            FirebaseApp.initializeApp(context, new FirebaseOptions.Builder().setProjectId(push.optString("project")).setApplicationId(push.optString("app"))
                .setApiKey(push.optString("key")).setGcmSenderId(push.optString("sender")).build());
        }
        return true;
    }

    /** Le dice al servidor en qué dirección despertar a este teléfono. */
    private static void register(Context context, String token) {
        JSONObject config = config(context);
        if (config == null) return;
        try {
            call(config, "device_push", new JSONObject().put("p_key", key(context)).put("p_token", token));
        } catch (IOException | JSONException e) {
            // se intenta otra vez al abrir el juego
        }
    }

    /* ---------- Recordatorios ---------- */
    /** Cambia los recordatorios de un grupo (la ciudad, los días…) y deja los demás. */
    static synchronized void plan(Context context, String group, String json) throws JSONException {
        JSONObject plan = new JSONObject(store(context).getString("plan", "{}"));
        plan.put(group, new JSONArray(json));
        store(context).edit().putString("plan", plan.toString()).apply();
        wind(context);
    }

    /** Muestra los que ya tocan y programa el siguiente. Devuelve si de paso preguntó por las novedades. Necesita un hilo aparte. */
    private static synchronized boolean ring(Context context) {
        boolean isAsked = false;
        try {
            JSONObject plan = new JSONObject(store(context).getString("plan", "{}"));
            long now = System.currentTimeMillis();
            List<JSONObject> due = new ArrayList<>();
            for (Iterator<String> groups = plan.keys(); groups.hasNext();) {
                JSONArray list = plan.getJSONArray(groups.next());
                for (int i = list.length() - 1; i >= 0; i--) {
                    JSONObject one = list.getJSONObject(i);
                    if (one.getLong("at") > now + 30000) continue;
                    list.remove(i);
                    if (now < one.optLong("until", one.getLong("at") + TOO_LATE)) due.add(one);
                }
            }
            store(context).edit().putString("plan", plan.toString()).apply();
            if (!due.isEmpty() && !GameActivity.isVisible) {
                isAsked = true;
                boolean isToday = check(context);
                for (JSONObject one : due) if (!isToday || !one.optBoolean("today")) show(context, one, one.getString("id"));
            }
        } catch (JSONException e) {
            store(context).edit().remove("plan").apply();
        }
        wind(context);
        return isAsked;
    }

    private static void wind(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent bell = PendingIntent.getBroadcast(context, 0, new Intent(context, Clock.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long next = Long.MAX_VALUE;
        try {
            JSONObject plan = new JSONObject(store(context).getString("plan", "{}"));
            for (Iterator<String> groups = plan.keys(); groups.hasNext();) {
                JSONArray list = plan.getJSONArray(groups.next());
                for (int i = 0; i < list.length(); i++) next = Math.min(next, list.getJSONObject(i).getLong("at"));
            }
        } catch (JSONException e) {
            // no hay nada que programar
        }
        if (next == Long.MAX_VALUE) alarms.cancel(bell);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, bell); // si el sistema lo retrasa, lo muestra Watch
    }

    /* ---------- Mostrar ---------- */
    @SuppressLint("NotificationPermission") // el permiso está en el manifiesto y se pide en Alerts
    private static void show(Context context, JSONObject one, String tag) throws JSONException {
        if (!isAllowed(context)) return;
        Notification.Builder note = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(context, one.getString("channel")) : oldBuilder(context);
        String go = one.optString("go"), text = one.optString("text");
        Intent open = new Intent(context, GameActivity.class).setAction("com.parchmentblitz.app.IR").putExtra("go", go).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        note.setSmallIcon(R.drawable.ic_aviso).setColor(0xFF8A5A1C).setContentTitle(one.getString("title")).setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(context, go.hashCode(), open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        Bitmap picture = picture(context, one.optString("pic"));
        if (picture != null) note.setLargeIcon(picture);
        manager(context).notify(tag, ID, note.build());
    }

    @SuppressWarnings("deprecation") // hasta Android 7 no hay canales
    private static Notification.Builder oldBuilder(Context context) {
        return new Notification.Builder(context).setDefaults(Notification.DEFAULT_ALL).setPriority(Notification.PRIORITY_HIGH);
    }

    /** Uno de los dibujos que vienen dentro de la app. */
    private static Bitmap picture(Context context, String file) {
        if (file.isEmpty()) return null;
        try (InputStream in = context.getAssets().open("juego/" + file)) {
            return BitmapFactory.decodeStream(in);
        } catch (IOException e) {
            return null; // aún no viene en esta versión
        }
    }

    /* ---------- Lo que despierta a la app ---------- */
    public static class Watch extends JobService {
        @Override
        public boolean onStartJob(JobParameters job) {
            new Thread(() -> {
                if (!ring(getApplicationContext())) check(getApplicationContext());
                jobFinished(job, false);
            }).start();
            return true;
        }

        @Override
        public boolean onStopJob(JobParameters job) {
            return false;
        }
    }

    /** La hora de un recordatorio, o el teléfono recién encendido. */
    public static class Clock extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            PendingResult result = goAsync();
            new Thread(() -> {
                ring(context.getApplicationContext());
                result.finish();
            }).start();
        }
    }

    public static class Push extends FirebaseMessagingService {
        @Override
        public void onMessageReceived(RemoteMessage message) {
            check(getApplicationContext());
        }

        @Override
        public void onNewToken(String token) {
            register(getApplicationContext(), token);
        }
    }
}
