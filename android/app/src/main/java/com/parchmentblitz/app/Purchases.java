package com.parchmentblitz.app;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryPurchasesParams;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/** Lleva las compras de Google Play al servidor del juego, que comprueba la firma y suma los diamantes. */
final class Purchases {
    private static final String SERVER = "https://qtpvcwrtxgoxjgsujzvm.supabase.co/functions/v1/comprar";
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    private Purchases() { }

    static BillingClient client(Context context, PurchasesUpdatedListener listener) {
        return BillingClient.newBuilder(context)
            .setListener(listener)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    static void connect(BillingClient client, Consumer<Boolean> done) {
        client.startConnection(new BillingClientStateListener() {
            private boolean answered;

            @Override
            public void onBillingSetupFinished(BillingResult result) {
                if (answered) return; // también avisa en cada reconexión
                answered = true;
                MAIN.post(() -> done.accept(result.getResponseCode() == BillingResponseCode.OK));
            }

            @Override
            public void onBillingServiceDisconnected() { }
        });
    }

    /** Entrega las compras pagadas que aún no se cerraron. */
    static void deliverPending(BillingClient client, Consumer<Boolean> done) {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(),
            (result, purchases) -> deliver(client, purchases, done));
    }

    /** Solo cierra una compra cuando el servidor confirma los diamantes; si no, se reintenta al abrir la app. */
    static void deliver(BillingClient client, List<Purchase> purchases, Consumer<Boolean> done) {
        new Thread(() -> {
            boolean delivered = true;
            for (Purchase purchase : purchases) {
                if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                if (send(purchase)) consume(client, purchase); else delivered = false;
            }
            boolean all = delivered;
            MAIN.post(() -> done.accept(all));
        }).start();
    }

    private static void consume(BillingClient client, Purchase purchase) {
        CountDownLatch closed = new CountDownLatch(1);
        client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(purchase.getPurchaseToken()).build(),
            (result, token) -> closed.countDown());
        try {
            closed.await(15, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static boolean send(Purchase purchase) {
        for (int attempt = 0; attempt < 3; attempt++) {
            try {
                if (attempt > 0) Thread.sleep(2000);
                int status = post(new JSONObject()
                    .put("data", purchase.getOriginalJson()).put("signature", purchase.getSignature()).toString());
                if (status == 200) return true;
                Log.w("ParchmentBlitz", "compra: respuesta " + status);
                if (status < 500) return false;
            } catch (IOException e) {
                Log.w("ParchmentBlitz", "compra: sin conexión", e);
            } catch (JSONException | InterruptedException e) {
                return false;
            }
        }
        return false;
    }

    private static int post(String body) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(SERVER).openConnection();
        try {
            connection.setConnectTimeout(10000);
            connection.setReadTimeout(15000);
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            try (OutputStream out = connection.getOutputStream()) {
                out.write(body.getBytes(StandardCharsets.UTF_8));
            }
            return connection.getResponseCode();
        } finally {
            connection.disconnect();
        }
    }
}
