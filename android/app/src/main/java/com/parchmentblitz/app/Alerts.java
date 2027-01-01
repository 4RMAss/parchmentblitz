package com.parchmentblitz.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import org.json.JSONException;

/**
 * Lo que el juego (avisos.js) puede pedir sobre los avisos, como window.ParchmentAlerts. Las respuestas
 * llegan a window.alertEvent. Los avisos en sí están en Notifier.
 */
final class Alerts {
    static final int PERMISSION = 73;

    private final Activity activity;
    private final WebView web;
    private boolean isGone;

    Alerts(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
    }

    /** on: puede avisar; ask: aún se puede pedir permiso; off: solo se cambia en los ajustes del teléfono. */
    @JavascriptInterface
    public String state() {
        if (Notifier.isAllowed(activity)) return "on";
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return "off";
        boolean isFirst = !answers().getBoolean("asked", false);
        return isFirst || activity.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) ? "ask" : "off";
    }

    @JavascriptInterface
    public void ask() {
        activity.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && "ask".equals(state())) activity.requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, PERMISSION);
            else tell();
        });
    }

    void onPermission(int[] results) {
        if (results.length > 0) answers().edit().putBoolean("asked", true).apply(); // vacío: se cerró sin contestar
        tell();
    }

    /** Abre los avisos de la app en los ajustes del teléfono. */
    @JavascriptInterface
    public void settings() {
        activity.runOnUiThread(() -> {
            try {
                activity.startActivity(Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, activity.getPackageName())
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", activity.getPackageName(), null)));
            } catch (ActivityNotFoundException e) {
                // este teléfono no tiene esa pantalla
            }
        });
    }

    @JavascriptInterface
    public String key() {
        return Notifier.key(activity);
    }

    @JavascriptInterface
    public void setUp(String json) throws JSONException {
        Notifier.setUp(activity.getApplicationContext(), json);
    }

    @JavascriptInterface
    public void plan(String group, String json) throws JSONException {
        Notifier.plan(activity.getApplicationContext(), group, json);
    }

    @JavascriptInterface
    public void stop() {
        Notifier.stop(activity.getApplicationContext());
    }

    /** Cuenta al juego cómo está el permiso: pudo cambiar en los ajustes del teléfono. */
    void tell() {
        send("{\"type\":\"state\",\"state\":\"" + state() + "\"}");
    }

    /** Se tocó un aviso con el juego abierto. */
    void go(String place) {
        send("{\"type\":\"go\",\"to\":\"" + place + "\"}");
    }

    private void send(String event) {
        if (!isGone) web.evaluateJavascript("window.alertEvent&&alertEvent(" + event + ")", null);
    }

    void destroy() {
        isGone = true;
    }

    private SharedPreferences answers() {
        return activity.getSharedPreferences("permisos", Activity.MODE_PRIVATE);
    }
}
