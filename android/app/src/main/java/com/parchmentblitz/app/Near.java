package com.parchmentblitz.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionOptions;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionType;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;
import java.nio.charset.StandardCharsets;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Salas con amigos que están al lado, sin internet: busca otros teléfonos por Bluetooth y wifi y pasa
 * mensajes entre ellos. El juego (sinconexion.js) la usa como window.ParchmentNear y recibe los avisos
 * en window.nearEvent. Quien crea la sala es el centro: los demás solo hablan con él.
 */
final class Near {
    static final int PERMISSIONS = 71, BLUETOOTH = 72;
    private static final String SERVICE = "com.parchmentblitz.app.sala1";

    private final Activity activity;
    private final WebView web;
    private final ConnectionsClient client;
    private Runnable next; // lo que espera a tener permiso y Bluetooth
    private boolean isGuest, isOpen, isGone;

    Near(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        client = Nearby.getConnectionsClient(activity);
    }

    /* ---------- Lo que pide el juego ---------- */
    @JavascriptInterface
    public void host(String name) {
        ready(() -> {
            isGuest = false;
            client.startAdvertising(name, SERVICE, links, new AdvertisingOptions.Builder().setStrategy(Strategy.P2P_STAR).setConnectionType(ConnectionType.NON_DISRUPTIVE).build())
                .addOnSuccessListener(done -> {
                    isOpen = true;
                    tell("hosting", null, null, null);
                })
                .addOnFailureListener(error -> {
                    if (!isOpen) fail(error); // si es la revancha, siguen los que ya estaban
                });
        });
    }

    /** La sala ya no admite a nadie más. */
    @JavascriptInterface
    public void close() {
        activity.runOnUiThread(client::stopAdvertising);
    }

    @JavascriptInterface
    public void search(String name) {
        ready(() -> client.startDiscovery(SERVICE, rooms, new DiscoveryOptions.Builder().setStrategy(Strategy.P2P_STAR).build()).addOnFailureListener(this::fail));
    }

    @JavascriptInterface
    public void join(String id, String name) {
        activity.runOnUiThread(() -> {
            isGuest = true;
            client.stopDiscovery(); // buscando, la conexión tarda más y falla
            client.requestConnection(name, id, links, new ConnectionOptions.Builder().setConnectionType(ConnectionType.NON_DISRUPTIVE).build()).addOnFailureListener(this::fail);
        });
    }

    @JavascriptInterface
    public void send(String id, String text) {
        client.sendPayload(id, Payload.fromBytes(text.getBytes(StandardCharsets.UTF_8)));
    }

    @JavascriptInterface
    public void stop() {
        activity.runOnUiThread(this::end);
    }

    void end() {
        next = null;
        isOpen = false;
        web.setKeepScreenOn(false);
        client.stopAdvertising();
        client.stopDiscovery();
        client.stopAllEndpoints();
    }

    /** Se cierra la ventana del juego. */
    void destroy() {
        end();
        isGone = true;
    }

    /* ---------- Permisos y Bluetooth ---------- */
    private static String[] needed() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) return new String[] { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.NEARBY_WIFI_DEVICES };
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) return new String[] { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION };
        return new String[] { Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION };
    }

    private void ready(Runnable action) {
        activity.runOnUiThread(() -> {
            next = action;
            web.setKeepScreenOn(true);
            check(true);
        });
    }

    /** Hace lo pedido si no falta nada; si falta, lo pide (una vez) o avisa al juego. */
    @SuppressLint("MissingPermission") // se comprueba en la línea anterior
    private void check(boolean asks) {
        if (next == null) return;
        for (String permission : needed()) {
            if (activity.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) continue;
            if (asks) activity.requestPermissions(needed(), PERMISSIONS); else stopWith("denied");
            return;
        }
        BluetoothManager manager = (BluetoothManager) activity.getSystemService(Context.BLUETOOTH_SERVICE);
        BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
        if (adapter != null && !adapter.isEnabled()) {
            try {
                activity.startActivityForResult(new Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), BLUETOOTH);
            } catch (ActivityNotFoundException | SecurityException e) {
                stopWith("radio");
            }
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S && Settings.Secure.getInt(activity.getContentResolver(), Settings.Secure.LOCATION_MODE, 1) == Settings.Secure.LOCATION_MODE_OFF) {
            stopWith("place"); // hasta Android 11, sin ubicación no se encuentra a nadie
            return;
        }
        Runnable action = next;
        next = null;
        action.run();
    }

    void onPermissions() {
        check(false);
    }

    void onBluetooth(boolean isOn) {
        if (isOn) check(false); else stopWith("radio");
    }

    /* ---------- Lo que va pasando ---------- */
    private final EndpointDiscoveryCallback rooms = new EndpointDiscoveryCallback() {
        @Override
        public void onEndpointFound(String id, DiscoveredEndpointInfo info) {
            tell("found", id, "name", info.getEndpointName());
        }

        @Override
        public void onEndpointLost(String id) {
            tell("lost", id, null, null);
        }
    };

    private final ConnectionLifecycleCallback links = new ConnectionLifecycleCallback() {
        @Override
        public void onConnectionInitiated(String id, ConnectionInfo info) {
            client.acceptConnection(id, messages); // el invitado ya eligió la sala por su nombre
        }

        @Override
        public void onConnectionResult(String id, ConnectionResolution result) {
            if (!isGuest) return; // quien entra se presenta con su primer mensaje
            if (result.getStatus().isSuccess()) tell("joined", id, null, null);
            else stopWith(String.valueOf(result.getStatus().getStatusCode()));
        }

        @Override
        public void onDisconnected(String id) {
            tell("gone", id, null, null);
        }
    };

    private final PayloadCallback messages = new PayloadCallback() {
        @Override
        public void onPayloadReceived(String id, Payload payload) {
            byte[] bytes = payload.asBytes();
            if (bytes != null) tell("data", id, "text", new String(bytes, StandardCharsets.UTF_8));
        }

        @Override
        public void onPayloadTransferUpdate(String id, PayloadTransferUpdate update) { }
    };

    private void fail(Exception error) {
        int code = error instanceof ApiException ? ((ApiException) error).getStatusCode() : -1;
        if (code == ConnectionsStatusCodes.STATUS_RADIO_ERROR || code == ConnectionsStatusCodes.STATUS_BLUETOOTH_ERROR) stopWith("radio");
        else if (code == ConnectionsStatusCodes.MISSING_SETTING_LOCATION_MUST_BE_ON) stopWith("place");
        else if (code >= 8029 && code <= 8039) stopWith("denied"); // MISSING_PERMISSION_…
        else stopWith(String.valueOf(code));
    }

    private void stopWith(String code) {
        end();
        tell("error", null, "code", code);
    }

    private void tell(String type, String id, String key, String value) {
        if (isGone) return;
        try {
            JSONObject event = new JSONObject().put("type", type).put("id", id);
            if (key != null) event.put(key, value);
            String json = event.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
            web.evaluateJavascript("window.nearEvent&&nearEvent(" + json + ")", null);
        } catch (JSONException e) {
            throw new IllegalStateException(e); // solo se guardan textos
        }
    }
}
