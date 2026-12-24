package com.parchmentblitz.app;

import android.app.Application;
import com.android.billingclient.api.BillingClient;

/** Al abrir la app, entrega las compras que quedaron a medias (sin internet o con el pago pendiente). */
public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        BillingClient client = Purchases.client(this, (result, purchases) -> { });
        Purchases.connect(client, connected -> {
            if (connected) Purchases.deliverPending(client, delivered -> client.endConnection());
        });
    }
}
