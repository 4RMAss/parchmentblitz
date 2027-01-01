package com.parchmentblitz.app;

import android.app.Application;
import com.android.billingclient.api.BillingClient;

/** Al arrancar, prepara los avisos al instante y entrega las compras que quedaron a medias (sin internet o con el pago pendiente). */
public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        Notifier.connect(this);
        BillingClient client = Purchases.client(this, (result, purchases) -> { });
        Purchases.connect(client, connected -> {
            if (connected) Purchases.deliverPending(client, delivered -> client.endConnection());
        });
    }
}
